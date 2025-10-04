for i in $(seq 1 13); do
  docker run -dit \
    --name labssh$i \
    --network labnet \
    -p $((2200+i)):22 \
    labpc:ssh
done

