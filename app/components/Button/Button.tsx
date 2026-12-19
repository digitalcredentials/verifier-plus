import type { ButtonProps } from './Button.d';
import styles from './Button.module.css';
export const Button = ({secondary = false, onClick = () => {}, text, icon = null, className = '', ariaDescribedBy}: ButtonProps) => {
  return (
    <button className={`${styles.button} ${secondary ? styles.secondaryButton : ''} ${className}`} onClick={onClick} aria-describedby={ariaDescribedBy}>
      {icon} {text}
    </button>
  )
}
