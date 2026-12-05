import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  DEFAULT_SECRET_CODE,
  evaluateBinaryOperation,
  isSecretUnlockSequence,
} from '../src/utils/calcEngine.js';

async function collectFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(full)));
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe('Phase 7 — Smart Calc Camouflage, Zero-History Vault & Accessibility', () => {
  it('evaluates calculator arithmetic accurately without eval()', () => {
    assert.equal(evaluateBinaryOperation('12', '+', '8'), '20');
    assert.equal(evaluateBinaryOperation('15', '-', '4.5'), '10.5');
    assert.equal(evaluateBinaryOperation('7', '×', '6'), '42');
    assert.equal(evaluateBinaryOperation('9', '÷', '3'), '3');
    assert.equal(evaluateBinaryOperation('9', '÷', '0'), 'Error');
  });

  it('detects secret 1995= unlock sequence', () => {
    assert.equal(DEFAULT_SECRET_CODE, '1995');
    assert.equal(isSecretUnlockSequence('1995'), true);
    assert.equal(isSecretUnlockSequence('1994'), false);
    assert.equal(isSecretUnlockSequence('2025', '2025'), true);
  });

  it('uses zero localStorage, sessionStorage, indexedDB, or history.pushState in client/src', async () => {
    const srcDir = path.resolve('src');
    const files = await collectFiles(srcDir);
    assert.ok(files.length >= 6);

    for (const file of files) {
      const content = await fs.readFile(file, 'utf8');
      assert.equal(
        /\b(localStorage|sessionStorage|indexedDB|history\.pushState)\b/.test(content),
        false,
        `Forbidden persistent storage or history API found in ${file}`
      );
    }
  });

  it('verifies triggerPanicExit wipes vault state in VaultContext.jsx and index.html is disguised as Smart Calc', async () => {
    const vaultSource = await fs.readFile(path.resolve('src/context/VaultContext.jsx'), 'utf8');
    assert.match(vaultSource, /setIsUnlocked\(false\)/);
    assert.match(vaultSource, /setUnlockedCase\(null\)/);
    assert.match(vaultSource, /setActiveTab\('overview'\)/);

    const html = await fs.readFile(path.resolve('index.html'), 'utf8');
    assert.match(html, /<title>Smart Calc<\/title>/);
    assert.equal(/gasha|gbv/i.test(html), false);
  });
});
