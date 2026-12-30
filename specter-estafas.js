#!/usr/bin/env node
import { cli } from './src/cli.js';

process.exitCode = cli(process.argv.slice(2));
