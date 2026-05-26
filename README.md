# Heliot

Heliot is a light web app to visually analyze [Eliot](https://github.com/itamarst/eliot) logs. I made this because `eliot-tree` gets rather finnicky when dealing with big unicode data.

Heliot requires a JSONL log file generated through the Eliot library, [see here for details.](https://eliot.readthedocs.io/en/stable/outputting/output.html#outputting-json-to-a-file)

```
from eliot import to_file
to_file(open("eliot.log", "ab"))
```

<img src="docs/BigData.png" width="900" />

---

Disclaimer: I have no affliation with Eliot. But I recommend it as it really simplifies logging for complex distributed systems.

# Quickstart

1. Run it in dev mode with `npm run dev`
2. Open a browser and go to `localhost:5173`
3. Drag and drop an eliot log file.
4. ???
5. Profit.