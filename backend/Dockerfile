FROM golang:1.22-alpine

WORKDIR /app

RUN apk add --no-cache git ca-certificates

COPY go.mod .
RUN go mod download

COPY . .
RUN go build -o /usr/local/bin/app

EXPOSE 8080

CMD ["/usr/local/bin/app"]
