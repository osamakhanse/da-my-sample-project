# Nimbus

A Vue 3 app for managing internal team schedules.

## Requirements

- Node.js
- A package manager

## Installation

```bash
yarn install
```

## Running the App

```bash
yarn dev
```

The app will start locally.

## Environment Variables

The app needs an API key to fetch schedule data.

```
VITE_API_KEY=your_key_here
```

## Project Structure

```
src/
  components/
  views/
  composables/
  utils/
```

## State Management

State is handled via a central store.

## Authentication

Users log in through SSO.

## API

The app talks to the internal scheduling service.

## Building for Production

```bash
yarn build
```

## Deployment

The build output is deployed to our hosting provider.

## Testing

```bash
yarn test
```

## Notes

Some features are still being worked on.