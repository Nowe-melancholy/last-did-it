#!/usr/bin/env node
/**
 * Quick validation script for skills - minimal version
 */

const fs = require('fs');
const path = require('path');

const ALLOWED_PROPERTIES = new Set(['name', 'description', 'license', 'allowed-tools', 'metadata']);

function parseYamlFrontmatter(text) {
  const result = {};
  const lines = text.split('\n');

  for (const line of lines) {
    const match = line.match(/^(\S+):\s*(.*)$/);
    if (match) {
      const [, key, value] = match;
      result[key] = value.trim();
    }
  }

  return result;
}

function validateSkill(skillPath) {
  const resolvedPath = path.resolve(skillPath);
  const skillMdPath = path.join(resolvedPath, 'SKILL.md');

  // Check SKILL.md exists
  if (!fs.existsSync(skillMdPath)) {
    return { valid: false, message: 'SKILL.md not found' };
  }

  // Read and validate frontmatter
  const content = fs.readFileSync(skillMdPath, 'utf-8');
  if (!content.startsWith('---')) {
    return { valid: false, message: 'No YAML frontmatter found' };
  }

  // Extract frontmatter
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) {
    return { valid: false, message: 'Invalid frontmatter format' };
  }

  const frontmatterText = match[1];

  // Parse YAML frontmatter
  let frontmatter;
  try {
    frontmatter = parseYamlFrontmatter(frontmatterText);
    if (typeof frontmatter !== 'object' || frontmatter === null) {
      return { valid: false, message: 'Frontmatter must be a YAML dictionary' };
    }
  } catch (e) {
    return { valid: false, message: `Invalid YAML in frontmatter: ${e.message}` };
  }

  // Check for unexpected properties
  const unexpectedKeys = Object.keys(frontmatter).filter(key => !ALLOWED_PROPERTIES.has(key));
  if (unexpectedKeys.length > 0) {
    return {
      valid: false,
      message: `Unexpected key(s) in SKILL.md frontmatter: ${unexpectedKeys.sort().join(', ')}. Allowed properties are: ${[...ALLOWED_PROPERTIES].sort().join(', ')}`
    };
  }

  // Check required fields
  if (!frontmatter.name) {
    return { valid: false, message: "Missing 'name' in frontmatter" };
  }
  if (!frontmatter.description) {
    return { valid: false, message: "Missing 'description' in frontmatter" };
  }

  // Validate name
  const name = (frontmatter.name || '').trim();
  if (name) {
    if (!/^[a-z0-9-]+$/.test(name)) {
      return { valid: false, message: `Name '${name}' should be hyphen-case (lowercase letters, digits, and hyphens only)` };
    }
    if (name.startsWith('-') || name.endsWith('-') || name.includes('--')) {
      return { valid: false, message: `Name '${name}' cannot start/end with hyphen or contain consecutive hyphens` };
    }
    if (name.length > 64) {
      return { valid: false, message: `Name is too long (${name.length} characters). Maximum is 64 characters.` };
    }
  }

  // Validate description
  const description = (frontmatter.description || '').trim();
  if (description) {
    if (description.includes('<') || description.includes('>')) {
      return { valid: false, message: 'Description cannot contain angle brackets (< or >)' };
    }
    if (description.length > 1024) {
      return { valid: false, message: `Description is too long (${description.length} characters). Maximum is 1024 characters.` };
    }
  }

  return { valid: true, message: 'Skill is valid!' };
}

// Main
if (require.main === module) {
  if (process.argv.length !== 3) {
    console.log('Usage: node quick_validate.js <skill_directory>');
    process.exit(1);
  }

  const { valid, message } = validateSkill(process.argv[2]);
  console.log(message);
  process.exit(valid ? 0 : 1);
}

module.exports = { validateSkill };
