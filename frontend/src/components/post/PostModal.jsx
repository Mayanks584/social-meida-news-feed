import React from 'react';
import { Modal } from '../common/Modal';
import { PostComposer } from './PostComposer';

export function PostModal({ isOpen, onClose, onPostCreated }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Compose Post">
      <div className="-m-5 mt-0">
        <PostComposer
          isModal
          onCloseModal={onClose}
          onPostCreated={(post) => {
            if (onPostCreated) onPostCreated(post);
            onClose();
          }}
        />
      </div>
    </Modal>
  );
}

