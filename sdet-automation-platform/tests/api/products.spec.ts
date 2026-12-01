
import { test, expect } from '@playwright/test';
import Ajv from 'ajv';

const productSchema = {
  type: 'object',
  required: ['id', 'name', 'price', 'stock'],
  properties: {
    id: { type: 'integer', minimum: 1 },
    name: { type: 'string', minLength: 1 },
    price: { type: 'integer', minimum: 0 },
    stock: { type: 'integer', minimum: 0 },
  },
  additionalProperties: false,
};

const ajv = new Ajv({ allErrors: true });

const validateProduct = ajv.compile(productSchema);

const validateProducts = ajv.compile({
  type: 'array',
  items: productSchema,
});

test.describe.configure({ mode: 'parallel' });

test('GET /api/products returns products', async ({ request }) => {
  const response = await request.get('/api/products');

  expect(response.status()).toBe(200);

  const products = await response.json();
  const valid = validateProducts(products);

  expect(
    valid,
    JSON.stringify(validateProducts.errors, null, 2)
  ).toBe(true);
});

test('should create, verify and delete a product', async ({ request }) => {
  const createResponse = await request.post('/api/products', {
    data: {
      name: 'Test Keyboard',
      price: 799,
      stock: 10
    }
  });

  expect(createResponse.status()).toBe(201);

  const createdProduct = await createResponse.json();
  const productId = createdProduct.id;

  try {
    const getResponse = await request.get('/api/products');
    expect(getResponse.status()).toBe(200);

    const products = await getResponse.json();

    const product = products.find(
      (p: { id: number }) => p.id === productId
    );

    expect(product).toMatchObject({
      name: 'Test Keyboard',
      price: 799,
      stock: 10
    });
  } finally {
    const deleteResponse = await request.delete(
      `/api/products/${productId}`
    );

    expect(deleteResponse.status()).toBe(204);
  }
});


test('POST /api/products should accept price and stock equal to zero', async ({ request }) => {
  const response = await request.post('/api/products', {
    data: {
      name: 'Boundary Test Product',
      price: 0,
      stock: 0
    }
  });

  expect(response.status()).toBe(201);

  const product = await response.json();

  expect(product.price).toBe(0);
  expect(product.stock).toBe(0);

  const deleteResponse = await request.delete(`/api/products/${product.id}`);
  expect(deleteResponse.status()).toBe(204);
});

test('POST /api/products should accept a name with 255 characters', async ({ request }) => {
  const name = 'A'.repeat(255);

  const response = await request.post('/api/products', {
    data: {
      name,
      price: 100,
      stock: 5
    }
  });

  expect(response.status()).toBe(201);

  const product = await response.json();

  try {
    const valid = validateProduct(product);

    expect(
      valid,
      JSON.stringify(validateProduct.errors, null, 2)
    ).toBe(true);

    expect(product.name).toBe(name);
  } finally {
    if (Number.isInteger(product.id) && product.id > 0) {
      const deleteResponse = await request.delete(`/api/products/${product.id}`);
      expect(deleteResponse.status()).toBe(204);
    }
  }
});

const invalidProducts = [
  { name: 'Negative price', data: { name: 'Test', price: -1, stock: 10 } },
  { name: 'Negative stock', data: { name: 'Test', price: 100, stock: -1 } },
  { name: 'Empty name', data: { name: '', price: 100, stock: 10 } },
  { name: 'Decimal price', data: { name: 'Test', price: 12.5, stock: 10 } },
  { name: 'String price', data: { name: 'Test', price: 'hello', stock: 10 } },
  { name: 'Name longer than 255 characters', data: { name: 'A'.repeat(256), price: 100, stock: 5 } },
  { name: 'Missing stock', data: { name: 'Test', price: 100 } }
];

for (const product of invalidProducts) {
  test(`POST /api/products rejects ${product.name}`, async ({ request }) => {
    const response = await request.post('/api/products', {
      data: product.data
    });

    expect(response.status()).toBe(400);

    const body = await response.json();
    expect(body.error).toBe('Invalid product data');
  });
}


test('POST /api/products returns correct product structure', async ({ request }) => {
  const response = await request.post('/api/products', {
    data: {
      name: 'Contract Test Product',
      price: 499,
      stock: 5
    }
  });

  expect(response.status()).toBe(201);

  const product = await response.json();

  try {
  const valid = validateProduct(product);

  expect(
    valid,
    JSON.stringify(validateProduct.errors, null, 2)
  ).toBe(true);

  expect(product).toMatchObject({
    name: 'Contract Test Product',
    price: 499,
    stock: 5
  });
} finally {
    if (Number.isInteger(product.id) && product.id > 0) {
      const deleteResponse = await request.delete(`/api/products/${product.id}`);
      expect(deleteResponse.status()).toBe(204);
    }
  }
});

