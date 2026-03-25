const AWS = require("aws-sdk");
require("dotenv").config();

const awsConfig = {
  region: process.env.AWS_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
};

AWS.config.update(awsConfig);

const s3Client = new AWS.S3();
const dynamoDocClient = new AWS.DynamoDB.DocumentClient();

module.exports = {
  s3Client,
  dynamoDocClient,
};
