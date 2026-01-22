import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'IVOO Backend API',
      version: '1.0.0',
      description: 'API documentation for IVOO Backend - Complete CRUD API with authentication and multi-tenant support',
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'x-api-key',
          description: 'Public API key for public endpoints',
        },
      },
      schemas: {
        User: {
          type: 'object',
          required: [ 'name', 'lastname', 'email', 'phone', 'password', 'username', 'dob', 'document'],
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            lastname: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            password: { type: 'string' },
            username: { type: 'string' },
            dob: { type: 'string', format: 'date' },
            document: { type: 'string' },
           }
        },
        UserResponse: {
          type: 'object',
          properties: {
            user: { $ref: '#/components/schemas/User' },
            token: { type: 'string' }
          }
        },
        Brand: {
          type: 'object',
          required: [ 'name', 'description', 'isActive'],
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            isActive: { type: 'boolean' },
          },
        },
        Device: {
          type: 'object',
          required: [ 'name', 'model_number', 'price', 'ram', 'color', 'status', 'brandId'],
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            model_number: { type: 'string' },
            price: { type: 'number' },
            ram: { type: 'string' },
            color: { type: 'string' },
            status: { type: 'string' },
            brandId: { type: 'integer' },
          },
        },
        Branch: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            tenantId: { type: 'integer' },
            isDeleted: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        CreateBranch: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
          },
        },
        UpdateBranch: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
          },
        },
      },
    },
    security: [{
      bearerAuth: []
    }]
  },
  apis: [
    './src/modules/**/*.routes.ts',
    './src/modules/**/*.controller.ts',
    './src/routes/*.ts',
    './src/controllers/*.ts'
  ],
};

const swaggerSpec = swaggerJsdoc(options);

export const setupSwagger = (app: Express) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
};
