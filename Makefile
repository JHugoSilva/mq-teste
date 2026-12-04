.PHONY: up down db api web install help

help:
	@echo "Comandos disponíveis:"
	@echo "  make up       - Sobe o banco no Docker"
	@echo "  make down     - Derruba os containers do Docker"
	@echo "  make install  - Instala dependências do backend e frontend"
	@echo "  make api      - Inicia o backend NestJS"
	@echo "  make web      - Inicia o frontend Next.js"

up:
	docker compose up -d

down:
	docker compose down

install:
	npm --prefix backend install
	npm --prefix frontend install

api:
	npm --prefix backend run start:dev

web:
	npm --prefix frontend run dev