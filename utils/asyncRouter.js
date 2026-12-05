const express = require('express');

module.exports = function createAsyncRouter() {
  const router = express.Router();
  for (const method of ['get', 'post', 'put', 'patch', 'delete', 'all']) {
    const register = router[method].bind(router);
    router[method] = (...args) => register(...args.map(handler => {
      if (typeof handler !== 'function' || handler.constructor.name !== 'AsyncFunction') return handler;
      return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
    }));
  }
  return router;
};
