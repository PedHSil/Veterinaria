/**
 * Erro com mensagem pensada pro usuario final. O errorHandler central so
 * repassa a mensagem de erros marcados como `expose` (estes aqui, e os
 * erros do proprio body-parser/express) - qualquer outro erro vira a
 * mensagem generica de 500, sem vazar detalhe interno.
 */
export class HttpError extends Error {
  statusCode: number;
  expose = true;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "HttpError";
  }
}
