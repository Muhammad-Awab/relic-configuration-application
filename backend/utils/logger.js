// Logger utility for production-ready logging
const fs = require('fs');
const path = require('path');

const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG'
};

const getLogPath = () => {
  const logsDir = path.join(__dirname, '../logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }
  return logsDir;
};

const formatLog = (level, message, context = {}) => {
  const timestamp = new Date().toISOString();
  return JSON.stringify({
    timestamp,
    level,
    message,
    ...context
  }) + '\n';
};

const logger = {
  error: (message, context) => {
    const logEntry = formatLog(LOG_LEVELS.ERROR, message, context);
    console.error(`[${LOG_LEVELS.ERROR}]`, message, context);
    
    if (process.env.NODE_ENV === 'production') {
      const logPath = path.join(getLogPath(), `error-${new Date().toISOString().split('T')[0]}.log`);
      fs.appendFileSync(logPath, logEntry);
    }
  },

  warn: (message, context) => {
    const logEntry = formatLog(LOG_LEVELS.WARN, message, context);
    console.warn(`[${LOG_LEVELS.WARN}]`, message, context);
    
    if (process.env.NODE_ENV === 'production') {
      const logPath = path.join(getLogPath(), `warn-${new Date().toISOString().split('T')[0]}.log`);
      fs.appendFileSync(logPath, logEntry);
    }
  },

  info: (message, context) => {
    if (process.env.LOG_LEVEL === 'debug' || process.env.NODE_ENV === 'development') {
      const logEntry = formatLog(LOG_LEVELS.INFO, message, context);
      console.log(`[${LOG_LEVELS.INFO}]`, message);
      
      if (process.env.NODE_ENV === 'production') {
        const logPath = path.join(getLogPath(), `info-${new Date().toISOString().split('T')[0]}.log`);
        fs.appendFileSync(logPath, logEntry);
      }
    }
  },

  debug: (message, context) => {
    if (process.env.LOG_LEVEL === 'debug') {
      console.debug(`[${LOG_LEVELS.DEBUG}]`, message, context);
    }
  }
};

module.exports = logger;
