const { onRequest } = require('firebase-functions/v2/https');
const next = require('next');

const dev = false;
// Conf: Point to the .next directory which we will copy into functions/
const app = next({
    dev,
    conf: { distDir: '.next' }
});
const handle = app.getRequestHandler();

exports.nextjs = onRequest({
    region: "asia-east1",
    minInstances: 0,
}, async (req, res) => {
    await app.prepare();
    return handle(req, res);
});
