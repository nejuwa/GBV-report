import { supabaseAdmin } from '../config/supabase.js';

/**
 * Side B Authentication, 2FA & Active Responder Guard:
 * Verifies Supabase Bearer JWT, checks public.responders by auth_user_id,
 * enforces is_active === true and is_2fa_enabled === true, and attaches req.responder.
 */
export async function requireResponderAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { data: userData, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !userData?.user) {
      return res.status(401).json({ error: 'Invalid or expired session token' });
    }

    const { data: responder, error: responderError } = await supabaseAdmin
      .from('responders')
      .select('id, full_name, role, organization_id, is_2fa_enabled, is_active')
      .eq('auth_user_id', userData.user.id)
      .maybeSingle();

    if (responderError) {
      return next(responderError);
    }

    if (!responder || responder.is_active !== true) {
      return res.status(403).json({
        error: 'Responder account is inactive or unauthorized',
      });
    }

    if (responder.is_2fa_enabled !== true) {
      return res.status(403).json({
        error: 'Two-factor authentication (2FA) must be enabled to access responder tools',
      });
    }

    req.responder = responder;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Role-based access control middleware for Side B responder endpoints.
 */
export function requireRoles(...allowedRoles) {
  const allowedSet = new Set(allowedRoles);
  return (req, res, next) => {
    if (!req.responder || !allowedSet.has(req.responder.role)) {
      return res.status(403).json({
        error: 'Insufficient role permissions for this resource',
      });
    }
    return next();
  };
}
