/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import isEmail from 'validator/lib/isEmail';
import React, { useCallback, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation, Trans } from 'react-i18next';
import { Form, Message } from 'semantic-ui-react';
import { useDidUpdate, usePrevious, useToggle } from '../../../lib/hooks';
import { Input } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import actions from '../../../actions';
import { useForm, useNestedRef } from '../../../hooks';
import { isUsername } from '../../../utils/validator';
import AccessTokenSteps from '../../../constants/AccessTokenSteps';
import TermsModal from './TermsModal';
import TotpChallengeModal from './TotpChallengeModal';

import logo from '../../../assets/images/logo.png';

import styles from './Content.module.scss';

const createMessage = (error) => {
  if (!error) {
    return error;
  }

  switch (error.message) {
    case 'Invalid credentials':
      return {
        type: 'error',
        content: 'common.invalidCredentials',
      };
    case 'Invalid email or username':
      return {
        type: 'error',
        content: 'common.invalidEmailOrUsername',
      };
    case 'Invalid password':
      return {
        type: 'error',
        content: 'common.invalidPassword',
      };
    case 'Admin login required to initialize instance':
      return {
        type: 'error',
        content: 'common.adminLoginRequiredToInitializeInstance',
      };
    case 'Email already in use':
      return {
        type: 'error',
        content: 'common.emailAlreadyInUse',
      };
    case 'Username already in use':
      return {
        type: 'error',
        content: 'common.usernameAlreadyInUse',
      };
    case 'Active users limit reached':
      return {
        type: 'error',
        content: 'common.activeUsersLimitReached',
      };
    case 'Failed to fetch':
      return {
        type: 'warning',
        content: 'common.noInternetConnection',
      };
    case 'Network request failed':
      return {
        type: 'warning',
        content: 'common.serverConnectionFailed',
      };
    default:
      return {
        type: 'warning',
        content: 'common.unknownError',
      };
  }
};

const Content = React.memo(() => {
  const bootstrap = useSelector(selectors.selectBootstrap);

  const {
    data: defaultData,
    isSubmitting,
    error,
    step,
  } = useSelector(selectors.selectAuthenticateForm);

  const dispatch = useDispatch();
  const [t] = useTranslation();
  const wasSubmitting = usePrevious(isSubmitting);

  const [data, handleFieldChange, setData] = useForm(() => {
    const initialData = {
      emailOrUsername: '',
      password: '',
      ...defaultData,
    };

    if (bootstrap.isDemoMode) {
      const params = new URLSearchParams(window.location.hash.slice(1));

      Object.keys(initialData).forEach((fieldName) => {
        const value = params.get(fieldName);

        if (value !== null) {
          initialData[fieldName] = value;
        }
      });
    }

    return initialData;
  });

  const message = useMemo(() => createMessage(error), [error]);
  const [focusPasswordFieldState, focusPasswordField] = useToggle();

  const [emailOrUsernameFieldRef, handleEmailOrUsernameFieldRef] = useNestedRef('inputRef');
  const [passwordFieldRef, handlePasswordFieldRef] = useNestedRef('inputRef');

  const handleSubmit = useCallback(() => {
    const cleanData = {
      ...data,
      emailOrUsername: data.emailOrUsername.trim(),
    };

    if (!isEmail(cleanData.emailOrUsername) && !isUsername(cleanData.emailOrUsername)) {
      emailOrUsernameFieldRef.current.select();
      dispatch(actions.authenticate.failure(new Error('Invalid email or username')));
      return;
    }

    if (!cleanData.password) {
      passwordFieldRef.current.focus();
      dispatch(actions.authenticate.failure(new Error('Invalid password')));
      return;
    }

    dispatch(entryActions.authenticate(cleanData));
  }, [dispatch, data, emailOrUsernameFieldRef, passwordFieldRef]);

  const handleMessageDismiss = useCallback(() => {
    dispatch(entryActions.clearAuthenticateError());
  }, [dispatch]);

  useEffect(() => {
    emailOrUsernameFieldRef.current.focus();
  }, [emailOrUsernameFieldRef]);

  useDidUpdate(() => {
    if (wasSubmitting && !isSubmitting && error) {
      switch (error.message) {
        case 'Invalid credentials':
        case 'Invalid email or username':
          emailOrUsernameFieldRef.current.select();

          break;
        case 'Invalid password':
          setData((prevData) => ({
            ...prevData,
            password: '',
          }));
          focusPasswordField();

          break;
        default:
      }
    }
  }, [isSubmitting, wasSubmitting, error]);

  useDidUpdate(() => {
    passwordFieldRef.current.focus();
  }, [focusPasswordFieldState]);

  return (
    <div className={styles.wrapper}>
      <main className={styles.login}>
        <div className={styles.form}>
          <img src={logo} alt="" className={styles.logo} />
          <h1 className={styles.title}>{bootstrap.instanceName || 'CAELUSMC'}</h1>
          <p className={styles.subtitle}>
            {t('common.logIn', {
              context: 'title',
            })}
          </p>
          {message && (
            <Message
              {...{
                [message.type]: true,
              }}
              visible
              content={t(message.content)}
              onDismiss={handleMessageDismiss}
            />
          )}
          <Form size="large" onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label htmlFor="emailOrUsername" className={styles.fieldLabel}>
                {t('common.emailOrUsername')}
              </label>
              <Input
                fluid
                ref={handleEmailOrUsernameFieldRef}
                id="emailOrUsername"
                name="emailOrUsername"
                value={data.emailOrUsername}
                maxLength={256}
                readOnly={isSubmitting}
                className={styles.input}
                onChange={handleFieldChange}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="password" className={styles.fieldLabel}>
                {t('common.password')}
              </label>
              <Input.Password
                fluid
                ref={handlePasswordFieldRef}
                id="password"
                name="password"
                value={data.password}
                maxLength={256}
                readOnly={isSubmitting}
                className={styles.input}
                onChange={handleFieldChange}
              />
            </div>
            <Form.Button
              fluid
              primary
              className={styles.submitButton}
              content={t('action.logIn')}
              loading={isSubmitting}
              disabled={isSubmitting}
            />
          </Form>
        </div>
        <p className={styles.poweredBy}>
          <span>CaelusMC © 2026</span>
          <span>
            <Trans i18nKey="common.poweredByPlanka">
              {'Powered by '}
              <a href="https://github.com/plankanban/planka" target="_blank" rel="noreferrer">
                PLANKA
              </a>
            </Trans>
          </span>
        </p>
      </main>
      <div className={styles.cover} />
      {step === AccessTokenSteps.ACCEPT_TERMS && <TermsModal />}
      {step === AccessTokenSteps.VERIFY_TOTP && <TotpChallengeModal />}
    </div>
  );
});

export default Content;
