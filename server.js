// This is used for getting user input.
import { createInterface } from "node:readline/promises";

import {
  S3Client,
  PutObjectCommand,
  CreateBucketCommand,
  DeleteObjectCommand,
  DeleteBucketCommand,
   // This command supersedes the ListObjectsCommand and is the recommended way to list objects.
  paginateListObjectsV2,
  GetObjectCommand,
  S3ServiceException,
} from "@aws-sdk/client-s3";

import express from 'express';


const app = express();

function helloFunc(){ return 'Hello World from gkds Node app'}
function dateFunc(){ return new Date().toISOString()}

function log() {
    console.log(dateFunc() +' --- server is running on port 5000')
}

// A region and credentials can be declared explicitly. For example
  // `new S3Client({ region: 'us-east-1', credentials: {...} })` would
  //initialize the client with those settings. However, the SDK will
  // use your local configuration and credentials if those properties
  // are not defined here.
 //const s3Client = new S3Client({});
  
app.get('/', (req, res) => {
  res.send(`
    <h1>welcome to gkds Node Example page</h1>
    <img src="/images/logo.png" alt="Logo">
    <link rel="stylesheet" href="/css/style.css">
    <script src="/js/script.js"></script>
  `);
});

const mydata = ["te","dada","perdrioux","sextape","chantage"]

app.get('/hello', (req, res) => {
  res.send(dateFunc()+' ;; Bonjour GKDS comment allez vous'+ mydata.reduce((acc,current) => acc.concat(current))
    );
});

 app.get('/mys3bucket', async (req, res) => {
  const result = await listMyBucket( {  bucketName: 'my-userdata-files-894565489370-eu-west-1-an', pageSize: '10' })
  res.send(result);
});

app.listen(5000, log)


/**
 * Log all of the object keys in a bucket.
 * @param {{ bucketName: string, pageSize: string }}
 */
export const listMyBucket = async ({ bucketName, pageSize }) => {
  const client = new S3Client({});
  /** @type {string[][]} */
  const objects = [];
  try {
    const paginator = paginateListObjectsV2(
      { client, /* Max items per page */ pageSize: Number.parseInt(pageSize) },
      { Bucket: bucketName },
    );

    for await (const page of paginator) {
      objects.push(page.Contents.map((o) => o.Key));
    }

    objects.forEach((objectList, pageNum) => {
		console.log(`Page ${pageNum + 1}\n------\n${objectList.map((o) => `• ${o}`).join("\n")}\n`,
      );
    });
   console.log("Data:"+ objects);	
   return 'data'+ objects;
   //.reduce((total, objectList) => total.concat(`Page ${pageNum + 1}\n------\n${objectList.join('--')} `));
	
  } catch (caught) {
    if(  caught instanceof S3ServiceException &&
      caught.name === "NoSuchBucket"
    ) {
      console.error(
        `Error from S3 while listing objects for "${bucketName}". The bucket doesn't exist.`,
      );
    } else if (caught instanceof S3ServiceException) {
      console.error(
        `Error from S3 while listing objects for "${bucketName}".  ${caught.name}: ${caught.message}`,
      );
    } else {
      throw caught;
    }
  }
	return 'data:'+objects;
};


export async function main() {
  
  // Create an Amazon S3 bucket. The epoch timestamp is appended
  // to the name to make it unique.
  const bucketName = `test-bucket-${Date.now()}`;
  await s3Client.send(
    new CreateBucketCommand({
      Bucket: bucketName,
    }),
  );

  // Put an object into an Amazon S3 bucket.
  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: "my-first-object.txt",
      Body: "Hello JavaScript SDK!",
    }),
  );

  // Read the object.
  const { Body } = await s3Client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: "my-first-object.txt",
    }),
  );

  console.log(await Body.transformToString());

  // Confirm resource deletion.
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const result = await prompt.question("Empty and delete bucket? (y/n) ");
  prompt.close();

  if (result === "y") {
    // Create an async iterator over lists of objects in a bucket.
    const paginator = paginateListObjectsV2(
      { client: s3Client },
      { Bucket: bucketName },
    );
    for await (const page of paginator) {
      const objects = page.Contents;
      if (objects) {
        // For every object in each page, delete it.
        for (const object of objects) {
          await s3Client.send(
            new DeleteObjectCommand({ Bucket: bucketName, Key: object.Key }),
          );
        }
      }
    }

    // Once all the objects are gone, the bucket can be deleted.
    await s3Client.send(new DeleteBucketCommand({ Bucket: bucketName }));
  }
}

// Call a function if this file was run directly. This allows the file
// to be runnable without running on import.
//import { fileURLToPath } from "node:url";
//if (process.argv[1] === fileURLToPath(import.meta.url)) {
//  main();
//}
