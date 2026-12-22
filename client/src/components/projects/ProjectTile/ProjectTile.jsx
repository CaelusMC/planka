/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import upperFirst from 'lodash/upperFirst';
import camelCase from 'lodash/camelCase';
import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';

import selectors from '../../../selectors';
import { ProjectBackgroundTypes } from '../../../constants/Enums';

import styles from './ProjectTile.module.scss';
import globalStyles from '../../../styles.module.scss';

const Sizes = {
  SMALL: 'small',
  LARGE: 'large',
};

// The project's identity everywhere it is mentioned: its color or picture, plus its initial.
const ProjectTile = React.memo(({ id, size, className }) => {
  const selectProjectById = useMemo(() => selectors.makeSelectProjectById(), []);
  const selectBackgroundImageById = useMemo(() => selectors.makeSelectBackgroundImageById(), []);

  const project = useSelector((state) => selectProjectById(state, id));

  const imageUrl = useSelector((state) => {
    if (!project || project.backgroundType !== ProjectBackgroundTypes.IMAGE) {
      return null;
    }

    const backgroundImage = selectBackgroundImageById(state, project.backgroundImageId);
    return backgroundImage ? backgroundImage.thumbnailUrls.outside360 : null;
  });

  if (!project) {
    return null;
  }

  return (
    <span
      aria-hidden
      className={classNames(
        styles.wrapper,
        styles[`wrapper${upperFirst(size)}`],
        project.backgroundType === ProjectBackgroundTypes.GRADIENT &&
          globalStyles[`background${upperFirst(camelCase(project.backgroundGradient))}`],
        className,
      )}
      style={imageUrl ? { background: `url("${imageUrl}") center / cover` } : undefined}
    >
      {!imageUrl && [...project.name.trim()][0]}
    </span>
  );
});

ProjectTile.propTypes = {
  id: PropTypes.string.isRequired,
  size: PropTypes.oneOf(Object.values(Sizes)),
  className: PropTypes.string,
};

ProjectTile.defaultProps = {
  size: Sizes.SMALL,
  className: undefined,
};

export default ProjectTile;
