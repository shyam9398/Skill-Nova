import React from 'react';
import { SkillNovaDocumentViewer, type SkillNovaDocumentViewerProps } from './SkillNovaDocumentViewer';

export type ResourceDocumentViewerProps = SkillNovaDocumentViewerProps;

/**
 * Shared in-platform document reader component used across Notes & Documents
 * and Interview Question document resources.
 */
export const ResourceDocumentViewer: React.FC<ResourceDocumentViewerProps> = (props) => {
  return <SkillNovaDocumentViewer {...props} />;
};
