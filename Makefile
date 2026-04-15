.PHONY: install dev build clean docker-build docker-push deploy

install:
	npm install

dev:
	npm run dev

build:
	npm run build

clean:
	rm -rf node_modules dist

docker-build:
	docker build -t hynoticworld:latest .

docker-push:
	rclone copy Dockerfile proton:docker-images/hynoticworld/

deploy:
	fly deploy
