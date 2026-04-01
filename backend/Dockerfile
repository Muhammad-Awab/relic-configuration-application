FROM node:18-alpine

WORKDIR /app

COPY package*.json ./   

RUN npm install

COPY . .

EXPOSE 5000

ENV NEW_RELIC_NO_CONFIG_FILE=true
ENV NEW_RELIC_DISTRIBUTED_TRACING_ENABLED=true
ENV NEW_RELIC_LOG=stdout

CMD ["npm" ,"start"]