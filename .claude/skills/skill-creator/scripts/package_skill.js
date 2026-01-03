#!/usr/bin/env node
/**
 * Skill Packager - Creates a distributable .skill file of a skill folder
 *
 * Usage:
 *     node package_skill.js <path/to/skill-folder> [output-directory]
 *
 * Example:
 *     node package_skill.js skills/public/my-skill
 *     node package_skill.js skills/public/my-skill ./dist
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { validateSkill } = require('./quick_validate.js');

function getAllFiles(dirPath, arrayOfFiles = [], basePath = dirPath) {
  const files = fs.readdirSync(dirPath);

  for (const file of files) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles, basePath);
    } else {
      arrayOfFiles.push(path.relative(basePath, fullPath));
    }
  }

  return arrayOfFiles;
}

function packageSkill(skillPath, outputDir = null) {
  const resolvedPath = path.resolve(skillPath);

  // Validate skill folder exists
  if (!fs.existsSync(resolvedPath)) {
    console.log(`❌ Error: Skill folder not found: ${resolvedPath}`);
    return null;
  }

  if (!fs.statSync(resolvedPath).isDirectory()) {
    console.log(`❌ Error: Path is not a directory: ${resolvedPath}`);
    return null;
  }

  // Validate SKILL.md exists
  const skillMdPath = path.join(resolvedPath, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    console.log(`❌ Error: SKILL.md not found in ${resolvedPath}`);
    return null;
  }

  // Run validation before packaging
  console.log('🔍 Validating skill...');
  const { valid, message } = validateSkill(resolvedPath);
  if (!valid) {
    console.log(`❌ Validation failed: ${message}`);
    console.log('   Please fix the validation errors before packaging.');
    return null;
  }
  console.log(`✅ ${message}\n`);

  // Determine output location
  const skillName = path.basename(resolvedPath);
  const outputPath = outputDir ? path.resolve(outputDir) : process.cwd();

  if (outputDir && !fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  const skillFilename = path.join(outputPath, `${skillName}.skill`);

  // Create the .skill file (zip format) using system zip command
  try {
    const parentDir = path.dirname(resolvedPath);
    const folderName = path.basename(resolvedPath);

    // Remove existing file if exists
    if (fs.existsSync(skillFilename)) {
      fs.unlinkSync(skillFilename);
    }

    // Get all files for logging
    const files = getAllFiles(resolvedPath);

    // Create zip using system command
    execSync(`cd "${parentDir}" && zip -r "${skillFilename}" "${folderName}"`, { stdio: 'pipe' });

    // Log added files
    for (const file of files) {
      console.log(`  Added: ${folderName}/${file}`);
    }

    console.log(`\n✅ Successfully packaged skill to: ${skillFilename}`);
    return skillFilename;
  } catch (e) {
    console.log(`❌ Error creating .skill file: ${e.message}`);
    return null;
  }
}

function main() {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.log('Usage: node package_skill.js <path/to/skill-folder> [output-directory]');
    console.log('\nExample:');
    console.log('  node package_skill.js skills/public/my-skill');
    console.log('  node package_skill.js skills/public/my-skill ./dist');
    process.exit(1);
  }

  const skillPath = args[0];
  const outputDir = args[1] || null;

  console.log(`📦 Packaging skill: ${skillPath}`);
  if (outputDir) {
    console.log(`   Output directory: ${outputDir}`);
  }
  console.log();

  const result = packageSkill(skillPath, outputDir);
  process.exit(result ? 0 : 1);
}

main();
