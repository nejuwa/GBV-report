/**
 * Pure arithmetic evaluator and secret '=' unlock detector for Smart Calc.
 * Zero eval() / Function() usage.
 */

export const DEFAULT_SECRET_CODE = '1995';

export function isSecretUnlockSequence(inputBuffer, secretCode = DEFAULT_SECRET_CODE) {
  const normalizedInput = typeof inputBuffer === 'string' ? inputBuffer.trim() : '';
  const normalizedSecret = typeof secretCode === 'string' ? secretCode.trim() : DEFAULT_SECRET_CODE;
  return normalizedSecret.length > 0 && normalizedInput === normalizedSecret;
}

export function evaluateBinaryOperation(leftStr, operator, rightStr) {
  const left = Number(leftStr);
  const right = Number(rightStr);

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return 'Error';
  }

  let result;
  switch (operator) {
    case '+':
      result = left + right;
      break;
    case '-':
      result = left - right;
      break;
    case '×':
    case '*':
      result = left * right;
      break;
    case '÷':
    case '/':
      if (right === 0) return 'Error';
      result = left / right;
      break;
    default:
      return String(right);
  }

  if (!Number.isFinite(result)) {
    return 'Error';
  }

  const rounded = Number(result.toPrecision(12));
  return String(rounded);
}

export function formatCalculatorDisplay(valueStr) {
  if (valueStr === 'Error') return 'Error';
  if (!valueStr) return '0';
  return valueStr;
}
