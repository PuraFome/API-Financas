class ErroDeDominio extends Error {
  constructor(status, message, campos) {
    super(message);
    this.name = 'ErroDeDominio';
    this.status = status;
    this.campos = campos;
  }
}

module.exports = ErroDeDominio;
