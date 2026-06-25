/**
 * @license
 * Copyright 2026 Imperio-Project
 * SPDX-License-Identifier: Apache-2.0
 */

import winston from 'winston';

const LOG_LEVEL = process.env['IMPERIO_LOG_LEVEL'] || 'info';

export const logger = winston.createLogger({
  level: LOG_LEVEL,

  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss.SSS',
    }),

    winston.format.errors({
      stack: true,
    }),

    winston.format.printf((info) => {
      const {
        level,
        timestamp,
        message,
        stack,
        ...metadata
      } = info;

      let output = `[IMPERIO] [${level.toUpperCase()}] ${timestamp} :: ${message}`;

      if (stack) {
        output += `\n${stack}`;
      }

      if (Object.keys(metadata).length > 0) {
        output += `\n${JSON.stringify(metadata, null, 2)}`;
      }

      return output;
    }),
  ),

  transports: [
    new winston.transports.Console({
      handleExceptions: true,
      handleRejections: true,
    }),
  ],

  exitOnError: false,
});

export default logger;
