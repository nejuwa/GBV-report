import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabaseAdmin } from '../src/config/supabase.js';

const BACKUP_TABLES = [
  'organizations',
  'legal_rights_guides',
  'reports',
  'report_messages',
  'referrals',
  'safety_plans',
  'case_evidence',
];

function getBackupKey() {
  const raw = process.env.BACKUP_ENCRYPTION_KEY || process.env.DATA_ENCRYPTION_KEY;
  if (!raw || !/^[0-9a-fA-F]{64}$/.test(raw.trim())) {
    throw new Error(
      'BACKUP_ENCRYPTION_KEY or DATA_ENCRYPTION_KEY (64-char hex) is required.'
    );
  }
  return Buffer.from(raw.trim(), 'hex');
}

export async function createEncryptedBackup(outPath) {
  const tables = {};
  const row_counts = {};

  for (const table of BACKUP_TABLES) {
    const { data, error } = await supabaseAdmin.from(table).select('*');
    if (error) {
      throw new Error(`Backup failed reading ${table}: ${error.message}`);
    }
    tables[table] = data || [];
    row_counts[table] = tables[table].length;
  }

  const payload = {
    exported_at: new Date().toISOString(),
    row_counts,
    tables,
  };
  const jsonBytes = Buffer.from(JSON.stringify(payload), 'utf8');
  const checksum_sha256 = crypto.createHash('sha256').update(jsonBytes).digest('hex');

  const key = getBackupKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  cipher.setAAD(Buffer.from(checksum_sha256, 'utf8'));
  const ciphertext = Buffer.concat([cipher.update(jsonBytes), cipher.final()]);
  const tag = cipher.getAuthTag();

  const bundle = {
    version: 'gasha-backup-v1',
    checksum_sha256,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  };

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(bundle), 'utf8');
  return { outPath, row_counts, checksum_sha256 };
}

export async function verifyEncryptedBackup(inPath) {
  const raw = await fs.readFile(inPath, 'utf8');
  const bundle = JSON.parse(raw);

  if (bundle.version !== 'gasha-backup-v1') {
    throw new Error('Unsupported backup bundle version.');
  }

  const key = getBackupKey();
  const iv = Buffer.from(bundle.iv, 'base64');
  const tag = Buffer.from(bundle.tag, 'base64');
  const ciphertext = Buffer.from(bundle.ciphertext, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv, {
    authTagLength: 16,
  });
  decipher.setAAD(Buffer.from(bundle.checksum_sha256, 'utf8'));
  decipher.setAuthTag(tag);

  const jsonBytes = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const actualHash = crypto.createHash('sha256').update(jsonBytes).digest('hex');

  if (actualHash !== bundle.checksum_sha256) {
    throw new Error('Backup SHA-256 checksum mismatch.');
  }

  const payload = JSON.parse(jsonBytes.toString('utf8'));
  return {
    exported_at: payload.exported_at,
    row_counts: payload.row_counts,
    tables: payload.tables,
  };
}

export async function restoreEncryptedBackup(inPath) {
  const { tables, row_counts } = await verifyEncryptedBackup(inPath);

  for (const table of BACKUP_TABLES) {
    const rows = tables[table] || [];
    if (rows.length > 0) {
      const { error } = await supabaseAdmin
        .from(table)
        .upsert(rows, { onConflict: 'id' });
      if (error) {
        throw new Error(`Restore failed on ${table}: ${error.message}`);
      }
    }
  }

  return { restored: true, row_counts };
}

const isDirectCli =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectCli) {
  const [command, flag, targetPath] = process.argv.slice(2);
  if (command === 'backup' && flag === '--out' && targetPath) {
    const res = await createEncryptedBackup(path.resolve(targetPath));
    console.log('Backup created:', res);
  } else if (command === 'verify' && flag === '--in' && targetPath) {
    const res = await verifyEncryptedBackup(path.resolve(targetPath));
    console.log('Backup verified:', {
      exported_at: res.exported_at,
      row_counts: res.row_counts,
    });
  } else if (command === 'restore' && flag === '--in' && targetPath) {
    const res = await restoreEncryptedBackup(path.resolve(targetPath));
    console.log('Backup restored:', res);
  } else {
    console.error(
      'Usage: node scripts/backup-and-restore.js <backup --out file | verify --in file | restore --in file>'
    );
    process.exit(1);
  }
}
