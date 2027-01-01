import React from "react";
import "./ToolBar.scss";

const ToolBar = ({
  toolbarStyle,
  orientation,
  isReversed,
  handleCloseToolBar,
  handleEnableDrawMode,
  Icons,
}) => {
  return (
    <aside
      id="toolbar"
      className={`
        toolbar--${toolbarStyle}
        toolbar--${orientation}
        ${isReversed ? "toolbar--reversed" : ""}
      `}
    >
      <div className="toolbar__close" onClick={handleCloseToolBar}>
        <button tabIndex={-1}>
          <Icons.Close size={16} />
        </button>
      </div>

      {
        toolbarStyle === "classic" && (
          <div className="toolbar__mode-switcher">
            <div className="toolbar__draglines toolbar__draglines--left">
              <div className="draglines">
                <div />
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>
            </div>

            <div className="toolbar__main-button">
              <button tabIndex={-1} title="Draw Mode" onClick={handleEnableDrawMode}>
                <Icons.PointerModeEnabled />
              </button>
            </div>

            <div className="toolbar__draglines toolbar__draglines--right">
              <div className="draglines">
                <div />
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>
            </div>
          </div>
        )
      }

      {
        toolbarStyle === "compact" && (
          <div className="toolbar__mode-switcher">
            <div className="toolbar__draglines toolbar__draglines--compact">
              <div className="draglines">
                <div />
                <div />
                <div />
                <div />
                <div />
                <div />
              </div>
            </div>

            <div className="toolbar__main-button toolbar__main-button--compact">
              <button tabIndex={-1} title="Draw Mode" onClick={handleEnableDrawMode}>
                <Icons.PointerModeEnabled />
              </button>
            </div>
          </div>
        )
      }
    </aside>
  );
};

export default ToolBar;
