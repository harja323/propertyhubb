function log(level, message, meta) {
  const time = new Date().toISOString();
  const base = '[' + time + '] [' + level + '] ' + message;
  if (meta) console.log(base, meta);
  else console.log(base);
}

module.exports = {
  info: (msg, meta) => log('INFO', msg, meta),
  warn: (msg, meta) => log('WARN', msg, meta),
  error: (msg, meta) => log('ERROR', msg, meta),
};
