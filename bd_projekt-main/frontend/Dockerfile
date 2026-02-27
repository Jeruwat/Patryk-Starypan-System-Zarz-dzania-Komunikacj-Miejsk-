FROM node:20-alpine
WORKDIR /app
# Kopiujemy pliki zależności
COPY package*.json ./
# Instalujemy zależności
RUN npm install
# Kopiujemy resztę plików
COPY . .
# Eksponujemy port Vite
EXPOSE 5173
# Uruchamiamy w trybie development z obsługą hosta dla Dockera
CMD ["npm", "run", "dev", "--", "--host"]
