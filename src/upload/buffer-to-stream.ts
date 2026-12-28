const bufferToStream = (buffer: Buffer) => {
  const { Readable } = require('stream');
  const readable = new Readable();
  readable.push(buffer);
  readable.push(null);
  return readable;
};

export { bufferToStream };
