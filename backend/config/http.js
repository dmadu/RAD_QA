/**
 * HTTP settings. The port comes from config/custom.js.
 */
const { custom } = require('./custom');

module.exports.port = custom.port;

module.exports.http = {};
