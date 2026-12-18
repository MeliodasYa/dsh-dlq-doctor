# dsh-dlq-doctor

Zero-token Kafka, RabbitMQ & SQS consumer reliability auditor: flags autoCommit:true / noAck:true data loss on crashes, acking/committing offsets before async processing finishes, swallowed catch blocks dropping poison messages without Dead-Letter Queue routing, unbounded channel.prefetch(0), and Kafka eachBatch handlers starving heartbeats, plus a DLQ retry router generator.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `dlq_doctor_scan`: Scan JS/TS and Python Kafka/AMQP/SQS consumers for autoCommit/noAck loss, pre-completion acks, missing DLQ handling, unbounded prefetch, and Kafka batch heartbeat starvation.
- `dlq_doctor_generate_handler`: Generate zero-dep retry/DLQ message wrapper & Kafka heartbeat-safe batch helper from 'topic=orders.events.v1 dlqTopic=orders.events.v1.dlq maxDeliveries=3'.

## Develop

```bash
npm run check
```

## License

MIT
