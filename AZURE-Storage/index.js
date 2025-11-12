const { BlobServiceClient } = require("@azure/storage-blob");

const accountName = process.env.AZURE_STORAGE_CONNECTION_STRING;

module.exports = async function (context, req) {

    let responseMessage = { "status": "" }
    try {

        if (!accountName) throw Error('Azure Storage connection string not found');

        const blobServiceClient = BlobServiceClient.fromConnectionString(accountName);

        const containerName = 'sample-container';
        const blobName = 'sample-textfile.txt';

        const containerClient = blobServiceClient.getContainerClient(containerName);
        const blockBlobClient = containerClient.getBlockBlobClient(blobName);

        if (req.query.operation === "create container") {

            const createContainerResponse = await containerClient.create();
            responseMessage.status = `Container created successfully. requestId: ${createContainerResponse.requestId}`;

        } else if (req.query.operation === "create blob") {

            const data = 'Hello, World!';
            const uploadBlobResponse = await blockBlobClient.upload(data, data.length);
            responseMessage.status = `Blob uploaded successfully. requestId: ${uploadBlobResponse.requestId}`;

            // ✅ Set blob expiry after specific duration (e.g., 1 hour)
            const expiryTime = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
            await blockBlobClient.setExpiry("Absolute", expiryTime);

            responseMessage.expiry = `Blob will expire at: ${expiryTime.toISOString()}`;

        } else if (req.query.operation === "delete container") {

            const deleteContainerResponse = await containerClient.delete();
            responseMessage.status = `Container deleted successfully. requestId: ${deleteContainerResponse.requestId}`;

        } else if (req.query.operation === "delete blob") {

            const deleteBlobResponse = await blockBlobClient.delete();
            responseMessage.status = `Blob deleted successfully. requestId: ${deleteBlobResponse.requestId}`;

        } else {
            responseMessage.status = "Invalid operation. Use one of: create container | create blob | delete container | delete blob";
        }

    } catch (error) {
        responseMessage.status = error.message || error.toString();
    } finally {
        context.res = {
            body: responseMessage
        };
    }
};