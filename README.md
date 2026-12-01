# SDET Automation Platform

[![SDET Automation Tests](https://github.com/antfra125/sdet-automation-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/antfra125/sdet-automation-platform/actions/workflows/ci.yml)

A containerized API test automation platform built with **Playwright, TypeScript, Express, PostgreSQL and Docker**, with automated testing through GitHub Actions.

The project focuses on reliable API testing, JSON Schema validation with Ajv, database verification, reusable fixtures and CI/CD integration.

## Tech Stack

`Playwright` · `TypeScript` · `Ajv` · `Node.js` · `Express` · `PostgreSQL` · `Docker` · `GitHub Actions`

## Architecture

```text
Playwright API Tests
        |
        v
    Express API
        |
        v
    PostgreSQL
```

Docker Compose orchestrates all services, using health checks to ensure the API and database are ready before testing.

## Test Coverage

The suite currently includes **15 automated tests** across four test files. The 12 tests in `products.spec.ts` cover:

- API requests and HTTP status validation.
- Positive and negative product scenarios.
- Product creation, retrieval and deletion.
- JSON Schema validation of the POST product response and every product in the GET list using a shared Ajv schema.
- Required fields, data types, positive product IDs and rejection of extra response fields.
- Zero price and stock, accepted names with 255 characters and rejected names with 256 characters.
- Invalid input including negative values, empty names, decimal or string prices and missing stock.

The remaining three tests cover:

- Retrieving a product by ID using a reusable fixture with automatic test data cleanup.
- Verifying that a created product is persisted in PostgreSQL.
- Verifying that DELETE removes the product from PostgreSQL.

## Running the Tests

**Requirements:** Git, Docker Desktop running with Linux containers, and Docker Compose. Ports 3000 and 5432 must be available for the API and PostgreSQL.

Clone the repository:

```bash
git clone https://github.com/antfra125/sdet-automation-platform.git
cd sdet-automation-platform/ecommers-api
```

Create a `.env` file inside `ecommers-api`:

```env
DB_PASSWORD=your_local_database_password
```

Run the complete test suite:

```bash
docker compose --profile test up --build --abort-on-container-exit --exit-code-from tests
```

Docker automatically starts PostgreSQL, initializes the database, starts the API and executes the Playwright tests.

PostgreSQL data is retained in a named Docker volume. The initialization script at `ecommers-api/db/init.sql` runs when the database is first created.

After the run, stop and remove the containers while retaining the database volume:

```bash
docker compose --profile test down
```

## CI/CD

GitHub Actions runs the automated test suite on pushes and pull requests targeting `main`.

The pipeline builds the Docker environment, executes the complete test suite and reports the results automatically. It uses the repository secret `DB_PASSWORD` for database configuration and cleans up containers and volumes after each run.

## Next Steps

- Expand API test coverage and edge cases.
- Improve test reporting with CI artifacts.
- Introduce database migrations.

---

*Built as a hands-on SDET portfolio project demonstrating API automation, database testing and CI/CD practices.*
