'use strict';
const { createApp } = require('./app');

try {
  const port = Number(process.env.PORT || 8080);
  createApp().listen(port, () => console.log(`goatlin-api listening on ${port}`));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
