"""
WebSocket routes — real-time Docker log streaming.
WS /ws/logs/{container_id} — stream live logs from a running container.
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from services.docker_build_service import stream_container_logs
import asyncio

router = APIRouter()


@router.websocket("/logs/{container_id}")
async def websocket_log_stream(websocket: WebSocket, container_id: str):
    """
    WebSocket endpoint for real-time log streaming from a Docker container.
    Connect with: ws://localhost:8000/ws/logs/<container_id>
    Streams log lines as they are produced. Auto-closes when container stops.
    """
    await websocket.accept()
    try:
        async for log_line in stream_container_logs(container_id):
            await websocket.send_text(log_line)
    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_text(f"[ERROR] {str(e)}")
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass
