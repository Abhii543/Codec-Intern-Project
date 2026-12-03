export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error);

  let failure = error;
  if (error.type === 'entity.parse.failed') {
    failure = new ApiError(400, 'INVALID_JSON', 'Send a valid JSON object.');
  } else if (error instanceof URIError && error.status === 400) {
    failure = new ApiError(400, 'INVALID_PATH', 'Use a valid request path.');
  } else if (error.type === 'entity.too.large') {
    failure = new ApiError(413, 'BODY_TOO_LARGE', 'The request body is too large.');
  } else if (error.status === 415) {
    failure = new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send JSON with a supported encoding.');
  } else if (!(error instanceof ApiError)) {
    console.error('Request failed:', error.name, error.code || '');
    failure = new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
  }

  res.status(failure.status).json({ error: { code: failure.code, message: failure.message } });
}
