import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { validateUsername, createUser } from '../utils/userManagerWrapper';

export default function FirebaseTest() {
  const [testResult, setTestResult] = useState<string>('');

  const testFirebaseConnection = async () => {
    try {
      setTestResult('Testing Firebase connection...');
      
      // Test username validation
      const validation = await validateUsername('testuser123');
      console.log('Username validation result:', validation);
      
      if (validation.isValid) {
        setTestResult('✅ Firebase connection successful! Username validation working.');
      } else {
        setTestResult('⚠️ Firebase connected but validation failed: ' + validation.error);
      }
    } catch (error) {
      console.error('Firebase test error:', error);
      setTestResult('❌ Firebase connection failed: ' + (error as Error).message);
    }
  };

  const testUserCreation = async () => {
    try {
      setTestResult('Testing user creation...');
      
      const testUser = await createUser({
        displayName: 'Test User',
        username: 'testuser' + Date.now(),
        dailyTarget: 10
      });
      
      setTestResult('✅ User created successfully! Username: ' + testUser.username);
    } catch (error) {
      console.error('User creation test error:', error);
      setTestResult('❌ User creation failed: ' + (error as Error).message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase Integration Test</Text>
      
      <TouchableOpacity style={styles.button} onPress={testFirebaseConnection}>
        <Text style={styles.buttonText}>Test Firebase Connection</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.button} onPress={testUserCreation}>
        <Text style={styles.buttonText}>Test User Creation</Text>
      </TouchableOpacity>
      
      {testResult ? (
        <View style={styles.resultContainer}>
          <Text style={styles.resultText}>{testResult}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    margin: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: '600',
  },
  resultContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  resultText: {
    fontSize: 14,
    lineHeight: 20,
  },
}); 