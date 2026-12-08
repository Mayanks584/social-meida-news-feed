import React from 'react';
import { Modal } from '../common/Modal';
import { PostComposer } from './PostComposer';

export function PostModal({ isOpen, onClose, onPostCreated }) {
  const handleCreated = (post) => {
    onPostCreated?.(post);
    onClose?.();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create post" maxWidth="max-w-xl">
      <PostComposer
        autoFocus
        onPostCreated={handleCreated}
        className="border-b-0 px-0 py-1 bg-transparent"
      />
    </Modal>
  );
}

export default PostModal;
