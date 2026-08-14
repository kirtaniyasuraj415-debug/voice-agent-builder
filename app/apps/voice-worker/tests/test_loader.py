"""Tests for the agent resolution loader using a fake Firestore client."""

from voice_worker.agent_payload import AgentConfig, AgentPayload
from voice_worker.loader import load_agent_payload


class FakeFirestore:
    def __init__(self, docs, queries):
        self.docs = docs
        self.queries = queries

    async def get_document(self, path):
        return self.docs.get(path)

    async def run_query(self, collection, field, op, value):
        return self.queries.get((collection, field), [])


async def test_load_agent_payload_resolves_published_version():
    firestore = FakeFirestore(
        docs={
            "calls/call-abc": {"agentId": "agent-1", "orgId": "org-1"},
            "agents/agent-1": {"publishedVersionId": "version-9", "phoneNumberId": "pn-1"},
            "agent_versions/version-9": {
                "config": {
                    "name": "Receptionist",
                    "purpose": "Answer calls",
                    "greeting": "Hello!",
                }
            },
        },
        queries={
            ("knowledge", "agentId"): [
                {"id": "k1", "type": "text", "title": "Hours", "text": "Open 9-5", "status": "ready"}
            ],
            ("agent_tools", "agentId"): [
                {"id": "t1", "type": "lead", "name": "Capture lead", "enabled": True}
            ],
        },
    )

    payload = await load_agent_payload(firestore, "call-call-abc")
    assert isinstance(payload, AgentPayload)
    assert payload.agent_id == "agent-1"
    assert payload.version_id == "version-9"
    assert payload.config.name == "Receptionist"
    assert len(payload.knowledge) == 1
    assert len(payload.tools) == 1
    assert payload.tools[0].type == "lead"


async def test_load_agent_payload_missing_published_version():
    firestore = FakeFirestore(
        docs={
            "calls/call-xyz": {"agentId": "agent-2", "orgId": "org-1"},
            "agents/agent-2": {},
        },
        queries={},
    )
    assert await load_agent_payload(firestore, "call-call-xyz") is None


async def test_load_agent_payload_unknown_room():
    firestore = FakeFirestore(docs={}, queries={})
    assert await load_agent_payload(firestore, "no-such-room") is None
