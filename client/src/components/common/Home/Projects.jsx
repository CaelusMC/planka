/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';

import selectors from '../../../selectors';
import { isUserAdminOrProjectOwner } from '../../../utils/record-helpers';
import ProjectCard from '../../projects/ProjectCard';

import styles from './Projects.module.scss';

const Projects = React.memo(({ ids, title, titleIcon, withTypeIndicator, onAdd }) => {
  const canAdd = useSelector((state) => {
    const user = selectors.selectCurrentUser(state);
    return isUserAdminOrProjectOwner(user);
  });

  const [t] = useTranslation();

  return (
    <section className={styles.wrapper}>
      {title && (
        <h2 className={styles.title}>
          {titleIcon && <Icon fitted name={titleIcon} className={styles.titleIcon} />}
          {t(title, {
            context: 'title',
          })}
        </h2>
      )}
      <div className={styles.grid}>
        {ids.map((id) => (
          <ProjectCard key={id} id={id} withTypeIndicator={withTypeIndicator} />
        ))}
        {onAdd && canAdd && (
          <button type="button" className={styles.addButton} onClick={onAdd}>
            <Icon fitted name="plus" />
            {t('action.createProject')}
          </button>
        )}
      </div>
      {ids.length === 0 && !(onAdd && canAdd) && (
        <p className={styles.empty}>{t('common.noProjectsToShow')}</p>
      )}
    </section>
  );
});

Projects.propTypes = {
  ids: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  title: PropTypes.string,
  titleIcon: PropTypes.string,
  withTypeIndicator: PropTypes.bool, // TODO: use plural form?
  onAdd: PropTypes.func,
};

Projects.defaultProps = {
  title: undefined,
  titleIcon: undefined,
  withTypeIndicator: false,
  onAdd: undefined,
};

export default Projects;
