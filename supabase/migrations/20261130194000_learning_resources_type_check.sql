-- Expand learning_resources_resource_type_check to allow notes, pdf, document, doc, link, external
ALTER TABLE public.learning_resources DROP CONSTRAINT IF EXISTS learning_resources_resource_type_check;
ALTER TABLE public.learning_resources ADD CONSTRAINT learning_resources_resource_type_check
  CHECK (resource_type IN ('pdf', 'notes', 'document', 'doc', 'link', 'external', 'video', 'presentation'));
