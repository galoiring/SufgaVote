// Local development without a MongoDB install: `npm run dev:memory`
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongod.getUri('sufgavote');
console.log('🧪 Using in-memory MongoDB (data is lost on restart)');
await import('./server.js');
