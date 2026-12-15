/**
 * Error a connector raises for the route layer. `message` is shown to customers,
 * so keep it plain; put technical detail in the log, not here.
 */
export class ConnectorError extends Error {
  constructor(code, message, { status = 400, ...extra } = {}) {
    super(message)
    this.name = 'ConnectorError'
    this.code = code
    this.status = status
    this.extra = extra
  }
}
