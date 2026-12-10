-- Keep scientific provenance, workflow history and audit when removing a find from the registry.
ALTER TABLE "PaleontologicalObject" ADD COLUMN deleted_at TIMESTAMPTZ;
