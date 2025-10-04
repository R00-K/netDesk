# Stop+remove any existing pc01..pc12 containers (safe to run repeatedly)
for i in $(seq 1 12); do
  name="pc$(printf "%02d" $i)"
  if docker ps -a --format '{{.Names}}' | grep -q "^${name}$"; then
    echo "Removing existing container: $name"
    sudo docker rm -f "$name"
  fi
done

# Now create the 12 containers (your original loop)
for i in $(seq 1 12); do
  sudo docker run -d \
    --name pc$(printf "%02d" $i) \
    --hostname pc$(printf "%02d" $i) \
    --network labnet \
    --ip 172.25.0.$((i+1)) \
    labpc:ssh
done

