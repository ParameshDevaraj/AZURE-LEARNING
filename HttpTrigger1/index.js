const tableStorage = require('../AZURE-Storage/tableStorage');

module.exports = async function (context, req) {
    context.log('HTTP trigger for storing device info');

    if (req.method !== 'POST') {
        context.res = {
            status: 405,
            body: { error: 'Method not allowed. Use POST with JSON device payload.' }
        };
        return;
    }

    const device1 = req.body;

    // Basic validation
    if (!device || (typeof device !== 'object')) {
        context.res = {
            status: 400,
            body: { error: 'Request body must be a JSON object with device information.' }
        };
        return;
    }

    if (!device.deviceId) {
        context.res = {
            status: 400,
            body: { error: 'deviceId is required.' }
        };
        return;
    }

    try {
        const stored = await tableStorage.upsertDevice(device);
        context.res = {
            status: 200,
            body: { success: true, stored }
        };
    } catch (err) {
        context.log.error('Failed to store device info', err);
        context.res = {
            status: 500,
            body: { error: 'Failed to store device info', detail: err.message 
        };
    }
};