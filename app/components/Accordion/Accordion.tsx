import React, { useEffect, useId, useState } from 'react';
import type { AccordionProps } from './Accordion.d';
import styles from './Accordion.module.css';

export const Accordion = ({iconClosed, iconOpen, title, onOpen, onClose, children}: AccordionProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  const toggleOpen = () => {
    setIsOpen(!isOpen);
  };

  // Used to set timers, start and stop polling, etc.
  useEffect(() => {
    if (isOpen) {
      onOpen && onOpen()
    } else {
      onClose && onClose()
    }
    // Cleanup
    return () => onClose && onClose();
  }, [isOpen]);

  return (
    <div>
      <button type="button" className={styles.button} onClick={toggleOpen} aria-expanded={isOpen} aria-controls={panelId}>
        <span className={styles.icon}>{isOpen ? iconOpen : iconClosed}</span>
        <span>{title}</span>
        <span className={styles.marker} aria-hidden="true">{isOpen ? '−' : '+'}</span>
      </button>
      <div id={panelId} className={styles.panel} hidden={!isOpen}>
        {isOpen && children}
      </div>
    </div>
  );
}
