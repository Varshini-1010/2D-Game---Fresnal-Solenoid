import { forwardRef } from 'react';
import { Link } from 'react-router-dom';
import { audio } from '../game/AudioManager.js';

/**
 * Shared button. Variants: primary (pulse), secondary (prism), ghost,
 * danger, icon, control. Pass `to` to render a router link instead.
 */
const Button = forwardRef(function Button(
  { variant = 'primary', size, block, icon: Icon, iconRight: IconRight, iconSize = 18, to, children, className = '', onClick, disabled, label, silent, ...rest },
  ref,
) {
  const classes = ['btn', `btn--${variant}`, size && `btn--${size}`, block && 'btn--block', className].filter(Boolean).join(' ');
  const handleClick = (e) => {
    if (disabled) {
      e.preventDefault();
      return;
    }
    if (!silent) audio.play('click');
    onClick?.(e);
  };
  const content = (
    <>
      {Icon && <Icon size={iconSize} aria-hidden="true" />}
      {children}
      {IconRight && <IconRight size={iconSize} aria-hidden="true" />}
    </>
  );
  if (to && !disabled) {
    return (
      <Link ref={ref} to={to} className={classes} onClick={handleClick} aria-label={label} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button ref={ref} type="button" className={classes} onClick={handleClick} disabled={disabled} aria-label={label} {...rest}>
      {content}
    </button>
  );
});

export default Button;
