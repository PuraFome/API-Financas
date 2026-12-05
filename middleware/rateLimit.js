module.exports = function rateLimit({ windowMs, max, message }) {
  const buckets = new Map();
  let nextCleanup = 0;

  return function limitRequests(req, res, next) {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
      }
      nextCleanup = now + Math.min(windowMs, 60_000);
    }

    const address = req.ip || req.socket.remoteAddress || 'unknown';
    let bucket = buckets.get(address);
    if (!bucket || bucket.resetAt <= now) {
      if (!bucket && buckets.size >= 5000) buckets.delete(buckets.keys().next().value);
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(address, bucket);
    }

    bucket.count += 1;
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, max - bucket.count)));

    if (bucket.count > max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
      return res.status(429).json({ erro: message });
    }
    next();
  };
};
