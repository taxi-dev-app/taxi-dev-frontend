import json
import re

logs_path = r"C:\Users\RUNNIE\.gemini\antigravity-ide\brain\5a57533f-5430-4bf6-b5d3-8dbcb693e483\.system_generated\logs\transcript.jsonl"

print("Searching transcript logs...")
with open(logs_path, "r", encoding="utf-8") as f:
    for line in f:
        if "disputes/page.tsx" in line:
            try:
                data = json.loads(line)
                # Check if this contains a view_file response or a file write
                if "tool_calls" in data:
                    for tc in data.get("tool_calls", []):
                        if tc.get("name") == "view_file" and "disputes/page.tsx" in tc.get("args", {}).get("AbsolutePath", ""):
                            print(f"Found view_file call at step {data.get('step_index')}")
                # Check if it has a file view output
                if data.get("type") == "VIEW_FILE" and data.get("status") == "DONE":
                    print(f"Found VIEW_FILE step {data.get('step_index')}")
                    content = data.get("content", "")
                    if "DisputeDetailModal" in content:
                        print("Modal code found!")
                        # print first 300 chars
                        print(content[:300])
            except Exception as e:
                pass
