#!/usr/bin/env python3
import sys
import subprocess
import platform
import socket
import re

def ping_host(ip_address):
    """
    Check if a host is reachable with strict verification
    Returns True if host is up, False otherwise
    """
    try:
        # Clear ARP cache first to avoid stale entries
        if platform.system().lower() == "windows":
            subprocess.run(['arp', '-d', ip_address], 
                         stdout=subprocess.DEVNULL, 
                         stderr=subprocess.DEVNULL)

        # Try a very quick ping first
        if platform.system().lower() == "windows":
            cmd = ["ping", "-n", "1", "-w", "500", ip_address]  # 500ms timeout
        else:
            cmd = ["ping", "-c", "1", "-W", "0.5", ip_address]
        
        result = subprocess.run(cmd, 
                              stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL,
                              timeout=1)
        
        if result.returncode == 0:
            # Double-check with a TCP connection
            try:
                sock = socket.create_connection((ip_address, 80), timeout=0.5)
                sock.close()
                return True
            except:
                pass
            # If TCP fails but ping worked, still return True
            return True
        
        return False
        
    except Exception as e:
        print(f"Error checking {ip_address}: {str(e)}", file=sys.stderr)
        return False
        
    except Exception as e:
        print(f"Error: {str(e)}", file=sys.stderr)
        return False

def main():
    if len(sys.argv) < 2:
        print("Usage: python3 network_util.py <ip_address>")
        sys.exit(1)
    
    ip_address = sys.argv[1]
    
    if ping_host(ip_address):
        print("up")
    else:
        print("down")

if __name__ == "__main__":
    main()