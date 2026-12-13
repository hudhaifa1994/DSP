FROM node:22-alpine
WORKDIR /app
COPY verification-service/server.mjs ./verification-service/server.mjs
COPY verification-service/public ./verification-service/public
RUN mkdir -p /data && chown node:node /data
ENV HOST=0.0.0.0 PORT=8787 CERTIFICATE_DATA_PATH=/data/certificates.json NODE_ENV=production
VOLUME ["/data"]
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e "fetch('http://127.0.0.1:8787/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "verification-service/server.mjs"]
