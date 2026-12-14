// Wrap async Express handlers and forward rejected promises to errorHandler.
export function asyncHandler(handler) {
  return (req, res, next) =>
    Promise.resolve()
      .then(() => handler(req, res, next))
      .catch(next);
}

export default asyncHandler;
