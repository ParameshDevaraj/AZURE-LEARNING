const fs = require('fs');
const path = require('path');
const { TableClient, TableServiceClient } = require("@azure/data-tables");

const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
const tableName = process.env.DEVICE_TABLE_NAME || 'DeviceInfo';
const localFallback = path.join(__dirname, '..', 'device_store.json');

async function ensureTableExists() {
  const serviceClient = TableServiceClient.fromConnectionString(connectionString);
  try {
    await serviceClient.createTable(tableName);
  } catch (err) {
    // If the table already exists, ignore the error
    if (!err.message || !/already exists/i.test(err.message)) {
      throw err;
    }
  }
}

async function upsertDeviceToTable(device) {
  if (!connectionString) throw new Error('AZURE_STORAGE_CONNECTION_STRING not set');

  await ensureTableExists();
  const client = TableClient.fromConnectionString(connectionString, tableName);

  const entity = {
    partitionKey: device.deviceType ? String(device.deviceType) : 'devices',
    rowKey: device.deviceId ? String(device.deviceId) : `${Date.now()}`,
    firmwareVersion: device.firmwareVersion || '',
    location: device.location || '',
    metadata: device.metadata ? JSON.stringify(device.metadata) : '',
    registeredAt: new Date().toISOString()
  };

  // Upsert (merge) so repeated sends update existing entry
  await client.upsertEntity(entity, 'Merge');
  return entity;
}

function upsertDeviceToLocalFile(device) {
  const record = {
    id: device.deviceId || `${Date.now()}`,
    deviceType: device.deviceType || 'unknown',
    firmwareVersion: device.firmwareVersion || '',
    location: device.location || '',
    metadata: device.metadata || {},
    registeredAt: new Date().toISOString()
  };

  let arr = [];
  try {
    if (fs.existsSync(localFallback)) {
      const content = fs.readFileSync(localFallback, 'utf8');
      arr = JSON.parse(content || '[]');
    }
  } catch (err) {
    // continue with empty array
  }
  arr.push(record);
  fs.writeFileSync(localFallback, JSON.stringify(arr, null, 2), 'utf8');
  return record;
}

async function upsertDevice(device) {
  // Minimal validation
  if (!device || Object.keys(device).length === 0) throw new Error('Empty device object');

  if (connectionString) {
    return await upsertDeviceToTable(device);
  } else {
    // Local fallback when running without Azure configuration
    return upsertDeviceToLocalFile(device);
  }
}

module.exports = {
  upsertDevice
};
